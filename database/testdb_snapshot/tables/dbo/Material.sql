SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Material] (
    [Material] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Type] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Material] PRIMARY KEY CLUSTERED ([Material] ASC)
);
GO
