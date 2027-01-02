SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Process] (
    [Process] smallint NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Work] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Type] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [MachineFlag] char(1) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Process] PRIMARY KEY CLUSTERED ([Process] ASC)
);
GO
