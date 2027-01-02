SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Code] (
    [KeyID] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Code] smallint NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Code] PRIMARY KEY CLUSTERED ([KeyID] ASC, [Name] ASC)
);
GO
